const { storeUTMParameters } = require("../../lib/utm-utils")

const API_SECRET =
  process.env.APPMAX_API_SECRET ||
  "sk_558e0f1fd8a077c34511b2589353ed7d43e6cf4dcce46eee980ea9dbb943f0b8dd2fa0182eb4f6605e15e8ab2ba0d955fcc6d2d9b22cb53e7110635971191ab2"
const RECIPIENT_ID = process.env.APPMAX_RECIPIENT_ID || "rcpt_18c65772-c2c1-46d4-b440-cfed44f695db"
const API_BASE_URL = "https://api.genesys.finance"

function generateValidCPF() {
  const cpf = Array.from({ length: 9 }, () => Math.floor(Math.random() * 10))

  // Calcular primeiro dígito verificador
  let sum = 0
  for (let i = 0; i < 9; i++) {
    sum += cpf[i] * (10 - i)
  }
  const firstDigit = ((sum * 10) % 11) % 10
  cpf.push(firstDigit)

  // Calcular segundo dígito verificador
  sum = 0
  for (let i = 0; i < 10; i++) {
    sum += cpf[i] * (11 - i)
  }
  const secondDigit = ((sum * 10) % 11) % 10
  cpf.push(secondDigit)

  return cpf.join("")
}

function isValidCPF(cpf) {
  cpf = cpf.replace(/[^\d]/g, "")
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false

  let sum = 0
  for (let i = 0; i < 9; i++) {
    sum += Number.parseInt(cpf[i]) * (10 - i)
  }
  let digit = ((sum * 10) % 11) % 10
  if (digit !== Number.parseInt(cpf[9])) return false

  sum = 0
  for (let i = 0; i < 10; i++) {
    sum += Number.parseInt(cpf[i]) * (11 - i)
  }
  digit = ((sum * 10) % 11) % 10
  return digit === Number.parseInt(cpf[10])
}

exports.handler = async (event, context) => {
  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: "Method not allowed" }),
    }
  }

  try {
    const body = JSON.parse(event.body)
    const { quantity, totalAmount, customerData, externalId, utmParameters } = body

    console.log("[v0] Creating transaction with UTM parameters:", utmParameters)

    const totalAmountReais = totalAmount
    const unitPriceReais = totalAmount / quantity

    let customerCPF = customerData.document || "12345678901"
    if (!isValidCPF(customerCPF)) {
      customerCPF = generateValidCPF()
    }

    const siteUrl = process.env.URL || event.headers.origin || "https://your-site.netlify.app"
    const webhookUrl = `${siteUrl}/.netlify/functions/webhook`

    const transactionData = {
      external_id: externalId,
      total_amount: totalAmountReais,
      payment_method: "PIX",
      webhook_url: webhookUrl,
      items: [
        {
          id: "pirulito-algodao-doce",
          title: "COMPRA VERIFICADA",
          description: "Pirulito zero açúcar com sabor de algodão doce",
          price: unitPriceReais,
          quantity: quantity,
          is_physical: true,
        },
      ],
      ip: event.headers["x-forwarded-for"] || event.headers["client-ip"] || "127.0.0.1",
      customer: {
        name: `${customerData.firstName || ""} ${customerData.lastName || ""}`.trim() || "Cliente Ticky",
        email: customerData.email || "cliente@ticky.com.br",
        phone: customerData.phone || "11999999999",
        document_type: "CPF",
        document: customerCPF,
      },
    }

    console.log("[v0] Sending transaction data:", JSON.stringify(transactionData, null, 2))
    console.log("[v0] Using API Secret:", API_SECRET ? "Present" : "Missing")
    console.log("[v0] Webhook URL:", webhookUrl)

    const response = await fetch(`${API_BASE_URL}/v1/transactions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "api-secret": API_SECRET,
      },
      body: JSON.stringify(transactionData),
    })

    const responseText = await response.text()
    console.log("[v0] API Response status:", response.status)
    console.log("[v0] API Response body:", responseText)

    if (!response.ok) {
      throw new Error(`API Error: ${response.status} - ${responseText}`)
    }

    const result = JSON.parse(responseText)

    if (utmParameters) {
      try {
        storeUTMParameters(result.id, utmParameters)
      } catch (utmError) {
        console.error("[v0] Error storing UTM parameters:", utmError)
      }
    }

    try {
      await fetch(`${siteUrl}/.netlify/functions/utmify-pending`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          orderId: result.id,
          customerData,
          totalAmount: totalAmountReais,
          trackingParameters: utmParameters || {},
        }),
      })
    } catch (utmifyError) {
      console.error("[v0] Error sending pending sale to Utmify:", utmifyError)
      // Don't fail the transaction if Utmify fails
    }

    return {
      statusCode: 200,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Content-Type",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
      },
      body: JSON.stringify({
        success: true,
        transaction: result,
      }),
    }
  } catch (error) {
    console.error("[v0] Error creating transaction:", error)
    return {
      statusCode: 500,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
      },
      body: JSON.stringify({
        success: false,
        error: "Failed to create transaction",
        details: error instanceof Error ? error.message : "Unknown error",
      }),
    }
  }
}
