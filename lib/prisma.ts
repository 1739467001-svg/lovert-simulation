import { PrismaClient } from '@prisma/client'
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3'
import dns from 'dns'

// Force IPv4 as default to avoid connection issues (ECONNRESET/Timeout) 
// especially when behind certain proxies or IPv6-only environments.
// We put this in prisma.ts because it's imported by almost all routes.
if (dns && dns.setDefaultResultOrder) {
    dns.setDefaultResultOrder('ipv4first')
}

const globalForPrisma = global as unknown as { prisma: PrismaClient }

// Create adapter. Note: DATABASE_URL is "file:./dev.db", better-sqlite3 needs path.
const adapter = new PrismaBetterSqlite3({
    url: 'dev.db'
})

export const prisma = (globalForPrisma.prisma as PrismaClient) || new PrismaClient({ adapter })

if (process.env.NODE_ENV !== 'production') {
    globalForPrisma.prisma = prisma
    // Log available models for debugging
    console.log('[Prisma] Available models:', Object.keys(prisma).filter(k => !k.startsWith('_') && !k.startsWith('$')))
}
