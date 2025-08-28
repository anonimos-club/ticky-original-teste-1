const utmStorage = new Map()

function captureUTMParameters() {
  if (typeof window === "undefined") return {}

  const urlParams = new URLSearchParams(window.location.search)
  const utmParams = {}

  const utmKeys = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"]

  utmKeys.forEach((key) => {
    const value = urlParams.get(key)
    if (value) {
      utmParams[key] = value
      localStorage.setItem(key, value)
    } else {
      const stored = localStorage.getItem(key)
      if (stored) {
        utmParams[key] = stored
      }
    }
  })

  return utmParams
}

function storeUTMParameters(transactionId, utmParams) {
  utmStorage.set(transactionId, utmParams)
  console.log(`[v0] Stored UTM parameters for transaction ${transactionId}:`, utmParams)
}

function getUTMParameters(transactionId) {
  return utmStorage.get(transactionId) || {}
}

function clearUTMParameters(transactionId) {
  utmStorage.delete(transactionId)
  console.log(`[v0] Cleared UTM parameters for transaction ${transactionId}`)
}

module.exports = {
  captureUTMParameters,
  storeUTMParameters,
  getUTMParameters,
  clearUTMParameters, // Added clearUTMParameters to exports
}
