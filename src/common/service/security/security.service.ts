import crypto from 'node:crypto';
import { BadRequestException, Injectable } from "@nestjs/common";
import { compare, hash } from "bcrypt";
import { ConfigService } from '@nestjs/config';
import { ENC_SECRET_KEY } from 'src/config';
import { IV_LENGTH } from './../../../config/config';


@Injectable()
export class SecurityService {

   constructor(private readonly configService: ConfigService) { }

   generateHash = async ({
      plaintext,
      salt = Number(this.configService.get<string>("SALT_ROUND"))
   }: {
      plaintext: string,
      salt?: number
   }): Promise<string> => {

      return await hash(plaintext, salt)
   }

   compareHash = async ({
      plaintext,
      cipherText
   }: {
      plaintext: string,
      cipherText: string
   }): Promise<boolean> => {

      return await compare(plaintext, cipherText)

   }



   generateEncryption = async (plaintext: string): Promise<string> => {
      const iv = crypto.randomBytes(Number(this.configService.get<string>("IV_LENGTH")))
      const ENC_KEY = this.configService.get<string>("ENC_SECRET_KEY") as string
      const cipherIV = crypto.createCipheriv('aes-256-cbc', ENC_KEY, iv)
      let cipherText = cipherIV.update(plaintext, 'utf-8', 'hex')
      cipherText += cipherIV.final('hex')
      return `${iv.toString('hex')}:${cipherText}`
   }

   generatDecryption = async (cipherText: string): Promise<string> => {

      const [iv, encryptedData] = cipherText.split(":") || [] as string[]
      if (!iv || !encryptedData) {
         throw new BadRequestException("Invalid encryption parts")
      }

      const ivLIKEBainary = Buffer.from(iv, 'hex')
      let deCipherIV = crypto.createDecipheriv('aes-256-cbc', ENC_SECRET_KEY, ivLIKEBainary)
      let plaintext = deCipherIV.update(encryptedData, 'hex', 'utf-8')
      plaintext += deCipherIV.final('utf-8')
      return plaintext
   }

}