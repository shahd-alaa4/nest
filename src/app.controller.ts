import { Controller, Get, Req, Res } from '@nestjs/common';
import { AppService } from './app.service';
import { pipeline } from "node:stream"
import { promisify } from "node:util"
import type { Request, Response } from 'express';
import { S3Service } from './common/service/s3.service';

const s3WriteStream = promisify(pipeline)


@Controller()
export class AppController {
  constructor(
    private readonly s3Service: S3Service,
    private readonly appService: AppService,
  ) { }

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }


  @Get("/uploads/*path")
  async getFile(@Req() req: Request, @Res() res: Response) {
    const { download, filename } = req.query as { download?: string, filename?: string }
    const { path } = req.params as { path: string[] }
    const Key = path.join("/")
    const { Body, ContentType } = await this.s3Service.getAsset({ Key })

    res.setHeader(
      "Content-Type",
      ContentType || "application/octet-stream"
    )
    res.set("Cross-Origin-Resource-Policy", "cross-origin")
    if (download === "true") {
      res.setHeader("Content-Disposition", `attachment; filename="${filename || Key.split("/").pop()}"`)
    }
    return await s3WriteStream(Body as NodeJS.ReadableStream, res)
  }


  @Get("/pre-signed/*path")
  async getFileLink(@Req() req: Request) {
    const { download, filename } = req.query as { download?: string, filename?: string }
    const { path } = req.params as { path: string[] }
    const Key = path.join("/")
    return await this.s3Service.createPreSinedFitchLink({ Key, download, filename })
  }
}
