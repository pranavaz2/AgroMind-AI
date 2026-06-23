const { prisma } = require('./src/config/db');

async function main() {
  console.log("Fetching recent crop scans...");
  const scans = await prisma.cropScan.findMany({
    orderBy: { createdAt: 'desc' },
    take: 10
  });
  
  scans.forEach((scan, index) => {
    console.log(`\n--- Scan #${index + 1} ---`);
    console.log(`ID: ${scan.id}`);
    console.log(`Crop: ${scan.cropName}`);
    console.log(`Status: ${scan.status}`);
    console.log(`Confidence: ${scan.confidence}%`);
    console.log(`Image URL: ${scan.imageUrl}`);
    console.log(`Summary: ${scan.aiSummary}`);
    console.log(`Created At: ${scan.createdAt}`);
  });
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
