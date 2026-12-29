import { Global, Module } from "@nestjs/common";
import { CrudEngine } from "./crud.engine";

@Global()
@Module({ providers: [CrudEngine], exports: [CrudEngine] })
export class CrudModule {}
