const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function main() {
  const rows = [
    {id:'seed-post-1',authorId:'seed-author-1',type:'link',url:'https://example.org',tags:['readme']},
    {id:'seed-post-2',authorId:'seed-author-2',type:'quote',quote:'Хорошая документация помогает разобраться в проекте.',quoteAuthor:'Readme',tags:['learn']},
  ];
  for(const post of rows) await prisma.post.upsert({where:{id:post.id},create:post,update:post});
  await prisma.comment.upsert({where:{id:'seed-comment-1'},create:{id:'seed-comment-1',postId:'seed-post-1',authorId:'seed-author-2',text:'Интересный материал!'},update:{}});
  await prisma.like.upsert({where:{postId_userId:{postId:'seed-post-1',userId:'seed-author-2'}},create:{postId:'seed-post-1',userId:'seed-author-2'},update:{}});
}
main().catch(e=>{console.error(e.message);process.exitCode=1;}).finally(()=>prisma.$disconnect());
