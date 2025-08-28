exports.handler = async (event, context) => {
  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: "Method not allowed" }),
    }
  }

  try {
    const webhookData = JSON.parse(event.body)
    console.log("[v0] Webhook received:", JSON.stringify(webhookData, null, 2))

    const { transaction, event: webhookEvent } = webhookData

    if (webhookEvent === "transaction.authorized" && transaction) {
      console.log("[v0] Payment authorized for transaction:", transaction.id)

      const siteUrl = process.env.URL || event.headers.origin || "https://your-site.netlify.app"

      try {
        await fetch(`${siteUrl}/.netlify/functions/utmify-conversion`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            transactionId: transaction.id,
            externalId: transaction.external_id,
            totalAmount: transaction.total_amount,
            status: "authorized",
          }),
        })
      } catch (utmifyError) {
        console.error("[v0] Error sending conversion to Utmify:", utmifyError)
      }
    }

    return {
      statusCode: 200,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
      },
      body: JSON.stringify({ received: true }),
    }
  } catch (error) {
    console.error("[v0] Webhook error:", error)
    return {
      statusCode: 500,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        error: "Webhook processing failed",
        details: error instanceof Error ? error.message : "Unknown error",
      }),
    }
  }
}
