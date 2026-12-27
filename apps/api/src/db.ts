import {Injectable,OnModuleDestroy} from '@nestjs/common';
import {PrismaClient} from '@pulse/db';
@Injectable()
export class Db extends PrismaClient implements OnModuleDestroy {
  async onModuleDestroy(){ await this.$disconnect(); }
}
