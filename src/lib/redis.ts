import { Redis } from '@upstash/redis'

// Helper function to clean environment variables (remove quotes if present)
const cleanEnvVar = (value: string | undefined): string => {
  if (!value) return ''
  // Remove surrounding quotes if present (handles both single and double quotes)
  return value.replace(/^["']+|["']+$/g, '').trim()
}

const redisUrl = cleanEnvVar(process.env.UPSTASH_REDIS_REST_URL)
const redisToken = cleanEnvVar(process.env.UPSTASH_REDIS_REST_TOKEN)

if (!redisUrl || !redisToken) {
  throw new Error(
    'Missing required Redis environment variables: UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN must be set'
  )
}

export const redis = new Redis({
  url: redisUrl,
  token: redisToken,
})

