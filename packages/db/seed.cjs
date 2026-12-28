const { PrismaClient } = require('@prisma/client');
const db = new PrismaClient();
async function seed() {
  const catalog = [
    ['coffee','Cà phê','agriculture','VND_KG',[['robusta','Robusta'],['arabica','Arabica']]],
    ['pepper','Hồ tiêu','agriculture','VND_KG',[['black','Tiêu đen'],['white','Tiêu trắng']]],
    ['durian','Sầu riêng','agriculture','VND_KG',[['ri6','Ri6'],['monthong','Monthong']]],
    ['gold','Vàng','metal','VND_TAEL',[['sjc-1l','Vàng miếng SJC 1 lượng']]],
  ];
  for (const [slug,name,category,defaultUnit,variants] of catalog) {
    const data = {slug,name,category,defaultUnit};
    const commodity = await db.commodity.upsert({where:{slug},create:data,update:data});
    for (const [key,label] of [...variants,['unspecified','Chưa phân loại']]) {
      const variant = {slug:key,name:label,commodityId:commodity.id,...(key==='sjc-1l'?{brand:'SJC',specification:'1 lượng'}:{})};
      await db.commodityVariant.upsert({where:{commodityId_slug:{commodityId:commodity.id,slug:key}},create:variant,update:variant});
    }
  }
  const regions = [['dak-lak','Đắk Lắk'],['dak-nong','Đắk Nông'],['gia-lai','Gia Lai'],['lam-dong','Lâm Đồng'],['binh-phuoc','Bình Phước'],['dong-nai','Đồng Nai'],['dong-thap','Đồng Tháp'],['ba-ria-vung-tau','Bà Rịa - Vũng Tàu'],['tien-giang','Tiền Giang'],['ho-chi-minh','TP.HCM']];
  for (const [slug,name] of regions) await db.region.upsert({where:{slug},create:{slug,name},update:{name}});
  const providers = [
    ['igold','iGold','https://igoldvn.com/api-cong-khai','https://igoldvn.com/api-cong-khai','Dữ liệu: iGold',true],
    ['bop','BOP Data','https://data.bop.ink/gia/nong-san-thuc-pham/gia-ca-phe-viet-nam','https://data.bop.ink/dieu-khoan-su-dung','BOP Data (data.bop.ink)',true],
    ['agromarket','Thông tin thị trường nông sản','https://thitruongnongsan.gov.vn/vn/nguonwmy.aspx','https://thitruongnongsan.gov.vn','Cổng Thông tin thị trường nông sản',true],
    ['nongsan360','Nông Sản 360','https://nongsan360.com/tai-lieu-api','https://nongsan360.com/quy-che','Nguồn: Nông Sản 360',Boolean(process.env.NONGSAN360_API_KEY?.trim())],
    ['dlpl','DLPL','https://api.dulieuphapluat.vn/tai-lieu/bo-du-lieu/commodity-prices','https://api.dulieuphapluat.vn/dieu-khoan','Dữ liệu từ dulieuphapluat.vn',process.env.DLPL_USAGE_APPROVED==='true'],
  ];
  for (const [slug,name,docsUrl,termsUrl,attribution,isActive] of providers) {
    const data={slug,name,docsUrl,termsUrl,attribution};
    await db.dataProvider.upsert({where:{slug},create:{...data,isActive},update:{...data,isActive}});
  }
}
seed().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>db.$disconnect());
