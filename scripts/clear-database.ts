import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function clearDatabase() {
    try {
        console.log('🗑️  开始清空数据库...')

        // 删除所有生成的文件记录
        const deletedFiles = await prisma.generatedFile.deleteMany({})
        console.log(`✅ 删除了 ${deletedFiles.count} 条生成文件记录`)

        // 删除所有消息
        const deletedMessages = await prisma.message.deleteMany({})
        console.log(`✅ 删除了 ${deletedMessages.count} 条消息记录`)

        // 删除所有项目
        const deletedProjects = await prisma.project.deleteMany({})
        console.log(`✅ 删除了 ${deletedProjects.count} 个项目`)

        console.log('✨ 数据库清空完成！')
    } catch (error) {
        console.error('❌ 清空数据库失败:', error)
    } finally {
        await prisma.$disconnect()
    }
}

clearDatabase()

