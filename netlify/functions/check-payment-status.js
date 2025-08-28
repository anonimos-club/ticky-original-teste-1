exports.handler = async (event, context) => {
  if (event.httpMethod !== "GET") {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: "Method not allowed" }),
    }
  }

  try {
    const { transactionId } = event.queryStringParameters || {}

    if (!transactionId) {
      return {
        statusCode: 400,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ error: "Transaction ID is required" }),
      }
    }

    const API_SECRET =
      process.env.APPMAX_API_SECRET ||
      "sk_558e0f1fd8a077c34511b2589353ed7d43e6cf4dcce46eee980ea9dbb943f0b8dd2fa0182eb4f6605e15e8ab2ba0d955fcc6d2d9b22cb53e7110635971191ab2"
    const API_BASE_URL = "https://api.genesys.finance"

    console.log("[v0] Checking payment status for transaction:", transactionId)

    const response = await fetch(`${API_BASE_URL}/v1/transactions/${transactionId}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "api-secret": API_SECRET,
      },
    })

    if (!response.ok) {
      throw new Error(`API Error: ${response.status}`)
    }

    const transaction = await response.json()
    console.log("[v0] Transaction status:", transaction.status)

    return {
      statusCode: 200,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
      },
      body: JSON.stringify({
        success: true,
        status: transaction.status,
        transaction: transaction,
      }),
    }
  } catch (error) {
    console.error("[v0] Error checking payment status:", error)
    return {
      statusCode: 500,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        success: false,
        error: "Failed to check payment status",
        details: error instanceof Error ? error.message : "Unknown error",
      }),
    }
  }
}
