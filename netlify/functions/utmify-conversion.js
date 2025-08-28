exports.handler = async (event, context) => {
  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: "Method not allowed" }),
    }
  }

  try {
    const { transactionId, externalId, totalAmount, status } = JSON.parse(event.body)

    console.log("[v0] Sending conversion to Utmify:", {
      transactionId,
      externalId,
      totalAmount,
      status,
    })

    const utmifyData = {
      pixel_id: "689c0d7321e1f0156c55e24e",
      event_type: "conversion",
      order_id: transactionId,
      external_id: externalId,
      order_value: totalAmount,
      currency: "BRL",
      status: status,
    }

    const response = await fetch("https://api.utmify.com.br/events", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(utmifyData),
    })

    if (!response.ok) {
      throw new Error(`Utmify API Error: ${response.status}`)
    }

    const result = await response.json()
    console.log("[v0] Utmify conversion response:", result)

    return {
      statusCode: 200,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
      },
      body: JSON.stringify({ success: true, result }),
    }
  } catch (error) {
    console.error("[v0] Error sending conversion to Utmify:", error)
    return {
      statusCode: 500,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        success: false,
        error: "Failed to send conversion to Utmify",
        details: error instanceof Error ? error.message : "Unknown error",
      }),
    }
  }
}
