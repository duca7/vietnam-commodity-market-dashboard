-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Unit" AS ENUM ('VND_KG', 'VND_TAEL');

-- CreateEnum
CREATE TYPE "QuoteKind" AS ENUM ('POINT', 'RANGE', 'BID_ASK');

-- CreateEnum
CREATE TYPE "RecordKind" AS ENUM ('OBSERVATION', 'DAILY');

-- CreateEnum
CREATE TYPE "Quality" AS ENUM ('REPORTED', 'ESTIMATED', 'REFERENCE');

-- CreateEnum
CREATE TYPE "SyncStatus" AS ENUM ('RUNNING', 'SUCCESS', 'FAILED');

-- CreateTable
CREATE TABLE "Commodity" (
    "id" SERIAL NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "defaultUnit" "Unit" NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Commodity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommodityVariant" (
    "id" SERIAL NOT NULL,
    "commodityId" INTEGER NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "grade" TEXT,
    "brand" TEXT,
    "purity" TEXT,
    "specification" TEXT,

    CONSTRAINT "CommodityVariant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Region" (
    "id" SERIAL NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "provinceCode" TEXT,

    CONSTRAINT "Region_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DataProvider" (
    "id" SERIAL NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "docsUrl" TEXT NOT NULL,
    "termsUrl" TEXT NOT NULL,
    "attribution" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "DataProvider_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PriceSeries" (
    "id" SERIAL NOT NULL,
    "providerId" INTEGER NOT NULL,
    "seriesKey" TEXT NOT NULL,
    "variantId" INTEGER NOT NULL,
    "regionId" INTEGER,
    "geographicScope" TEXT NOT NULL,
    "publisher" TEXT NOT NULL,
    "marketType" TEXT NOT NULL,
    "unit" "Unit" NOT NULL,
    "quoteKind" "QuoteKind" NOT NULL,

    CONSTRAINT "PriceSeries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PriceQuote" (
    "id" SERIAL NOT NULL,
    "seriesId" INTEGER NOT NULL,
    "quoteKind" "QuoteKind" NOT NULL,
    "syncLogId" INTEGER NOT NULL,
    "recordKind" "RecordKind" NOT NULL,
    "observationKey" TEXT NOT NULL,
    "marketDate" DATE NOT NULL,
    "observedAt" TIMESTAMPTZ(3),
    "fetchedAt" TIMESTAMPTZ(3) NOT NULL,
    "price" DECIMAL(18,2),
    "priceMin" DECIMAL(18,2),
    "priceMax" DECIMAL(18,2),
    "buyPrice" DECIMAL(18,2),
    "sellPrice" DECIMAL(18,2),
    "quality" "Quality" NOT NULL,
    "sourceUrl" TEXT NOT NULL,

    CONSTRAINT "PriceQuote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DataSyncLog" (
    "id" SERIAL NOT NULL,
    "providerId" INTEGER NOT NULL,
    "commodityId" INTEGER,
    "status" "SyncStatus" NOT NULL,
    "startedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMPTZ(3),
    "fetched" INTEGER NOT NULL DEFAULT 0,
    "inserted" INTEGER NOT NULL DEFAULT 0,
    "updated" INTEGER NOT NULL DEFAULT 0,
    "rejected" INTEGER NOT NULL DEFAULT 0,
    "errorCode" TEXT,

    CONSTRAINT "DataSyncLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Commodity_slug_key" ON "Commodity"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "CommodityVariant_commodityId_slug_key" ON "CommodityVariant"("commodityId", "slug");

-- CreateIndex
CREATE UNIQUE INDEX "Region_slug_key" ON "Region"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "DataProvider_slug_key" ON "DataProvider"("slug");

-- CreateIndex
CREATE INDEX "PriceSeries_variantId_regionId_idx" ON "PriceSeries"("variantId", "regionId");

-- CreateIndex
CREATE UNIQUE INDEX "PriceSeries_providerId_seriesKey_key" ON "PriceSeries"("providerId", "seriesKey");

-- CreateIndex
CREATE UNIQUE INDEX "PriceSeries_id_quoteKind_key" ON "PriceSeries"("id", "quoteKind");

-- CreateIndex
CREATE INDEX "PriceQuote_seriesId_recordKind_marketDate_observedAt_idx" ON "PriceQuote"("seriesId", "recordKind", "marketDate", "observedAt");

-- CreateIndex
CREATE UNIQUE INDEX "PriceQuote_seriesId_recordKind_observationKey_key" ON "PriceQuote"("seriesId", "recordKind", "observationKey");

-- CreateIndex
CREATE INDEX "DataSyncLog_providerId_startedAt_idx" ON "DataSyncLog"("providerId", "startedAt" DESC);

-- AddForeignKey
ALTER TABLE "CommodityVariant" ADD CONSTRAINT "CommodityVariant_commodityId_fkey" FOREIGN KEY ("commodityId") REFERENCES "Commodity"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PriceSeries" ADD CONSTRAINT "PriceSeries_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "DataProvider"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PriceSeries" ADD CONSTRAINT "PriceSeries_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "CommodityVariant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PriceSeries" ADD CONSTRAINT "PriceSeries_regionId_fkey" FOREIGN KEY ("regionId") REFERENCES "Region"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PriceQuote" ADD CONSTRAINT "PriceQuote_seriesId_quoteKind_fkey" FOREIGN KEY ("seriesId", "quoteKind") REFERENCES "PriceSeries"("id", "quoteKind") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PriceQuote" ADD CONSTRAINT "PriceQuote_syncLogId_fkey" FOREIGN KEY ("syncLogId") REFERENCES "DataSyncLog"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DataSyncLog" ADD CONSTRAINT "DataSyncLog_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "DataProvider"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DataSyncLog" ADD CONSTRAINT "DataSyncLog_commodityId_fkey" FOREIGN KEY ("commodityId") REFERENCES "Commodity"("id") ON DELETE SET NULL ON UPDATE CASCADE;


ALTER TABLE "PriceQuote" ADD CONSTRAINT price_shape CHECK (
  ("quoteKind" = 'POINT' AND "price" IS NOT NULL AND num_nonnulls("priceMin","priceMax","buyPrice","sellPrice") = 0)
  OR ("quoteKind" = 'RANGE' AND num_nonnulls("priceMin","priceMax") = 2 AND "priceMin" <= "priceMax" AND num_nonnulls("price","buyPrice","sellPrice") = 0)
  OR ("quoteKind" = 'BID_ASK' AND num_nonnulls("buyPrice","sellPrice") >= 1 AND num_nonnulls("price","priceMin","priceMax") = 0)
);
ALTER TABLE "PriceQuote" ADD CONSTRAINT positive_prices CHECK (
  "price" > 0 AND "priceMin" > 0 AND "priceMax" > 0 AND "buyPrice" > 0 AND "sellPrice" > 0
);
