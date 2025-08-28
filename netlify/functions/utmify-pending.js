exports.handler = async (event, context) => {
  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: "Method not allowed" }),
    }
  }

  try {
    const { orderId, customerData, totalAmount, trackingParameters } = JSON.parse(event.body)

    console.log("[v0] Sending pending sale to Utmify:", {
      orderId,
      totalAmount,
      trackingParameters,
    })

    const utmifyData = {
      pixel_id: "689c0d7321e1f0156c55e24e",
      event_type: "pending_sale",
      order_id: orderId,
      customer_email: customerData.email,
      customer_name: `${customerData.firstName} ${customerData.lastName}`,
      order_value: totalAmount,
      currency: "BRL",
      utm_source: trackingParameters.utm_source || "",
      utm_medium: trackingParameters.utm_medium || "",
      utm_campaign: trackingParameters.utm_campaign || "",
      utm_term: trackingParameters.utm_term || "",
      utm_content: trackingParameters.utm_content || "",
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
    console.log("[v0] Utmify pending sale response:", result)

    return {
      statusCode: 200,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
      },
      body: JSON.stringify({ success: true, result }),
    }
  } catch (error) {
    console.error("[v0] Error sending pending sale to Utmify:", error)
    return {
      statusCode: 500,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        success: false,
        error: "Failed to send pending sale to Utmify",
        details: error instanceof Error ? error.message : "Unknown error",
      }),
    }
  }
}
