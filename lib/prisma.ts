import { PrismaClient } from '@prisma/client'
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3'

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
