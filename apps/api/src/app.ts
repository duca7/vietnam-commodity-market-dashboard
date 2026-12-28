import {Controller,Get,Header,Module,Param,Query,BadRequestException,ParseIntPipe} from '@nestjs/common';
import {APP_GUARD} from '@nestjs/core';
import {ScheduleModule} from '@nestjs/schedule';
import {ThrottlerGuard,ThrottlerModule} from '@nestjs/throttler';
import {Db} from './db';
import {Filters,Market} from './market';
import {Sync} from './sync';
@Controller()
class Api {
  constructor(private readonly market:Market,private readonly db:Db){}
  @Get('health') async health(){await this.db.$queryRaw`SELECT 1`;return {data:{status:'ok'}};}
  @Get('commodities') async commodities(){return {data:await this.market.commodities()};}
  @Get('commodities/:slug') async commodity(@Param('slug') slug:string){return {data:await this.market.commodity(slug)};}
  @Get('prices/latest') @Header('Cache-Control','public, max-age=30') latest(@Query() q:Filters){return this.market.latest(q);}
  @Get('prices/outlook') @Header('Cache-Control','public, max-age=30')
  async outlook(@Query('seriesId',ParseIntPipe) seriesId:number){
    if(!Number.isSafeInteger(seriesId)||seriesId<1||seriesId>2147483647) throw new BadRequestException('Mã chuỗi giá không hợp lệ.');
    return {data:await this.market.outlook(seriesId)};
  }
  @Get('prices/history') @Header('Cache-Control','public, max-age=60') history(@Query() q:Filters){return this.market.history(q);}
  @Get('prices/compare') compare(@Query() q:Filters){return this.market.history(q);}
  @Get('prices/regional') regional(@Query() q:Filters){return this.market.latest({...q,sort:q.sort??'region'},true);}
  @Get('market/overview') @Header('Cache-Control','public, max-age=30') async overview(@Query() q:Filters){return {data:await this.market.overview(q)};}
  @Get('market/insights') async insights(@Query() q:Filters){return {data:await this.market.insights(q)};}
  @Get('providers/status') async status(){return {data:await this.market.status()};}
}
@Module({imports:[ScheduleModule.forRoot(),ThrottlerModule.forRoot([{ttl:60000,limit:240}])],controllers:[Api],providers:[Db,Market,Sync,{provide:APP_GUARD,useClass:ThrottlerGuard}]})
export class App {}
