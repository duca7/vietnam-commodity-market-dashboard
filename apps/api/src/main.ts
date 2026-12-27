import 'reflect-metadata';
import {NestFactory} from '@nestjs/core';
import {ValidationPipe} from '@nestjs/common';
import {DocumentBuilder,SwaggerModule} from '@nestjs/swagger';
import {App} from './app';
async function start(){
  const app=await NestFactory.create(App);
  app.enableShutdownHooks();
  if(process.env.TRUST_PROXY==='true') app.getHttpAdapter().getInstance().set('trust proxy',1);
  app.enableCors({origin:process.env.WEB_ORIGIN||'http://localhost:3000',methods:['GET']});
  app.setGlobalPrefix('api');
  app.useGlobalPipes(new ValidationPipe({transform:true,whitelist:true,forbidNonWhitelisted:true}));
  SwaggerModule.setup('api/docs',app,SwaggerModule.createDocument(app,new DocumentBuilder().setTitle('MARKET PULSE').setVersion('1').setDescription('Giá thị trường Việt Nam. Ngày thị trường theo Asia/Ho_Chi_Minh.').build()));
  await app.listen(Number(process.env.API_PORT||4000),process.env.API_HOST||'127.0.0.1');
}
void start();
