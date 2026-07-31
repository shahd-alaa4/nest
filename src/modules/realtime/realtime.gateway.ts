import {
  Ack,
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from "@nestjs/websockets";
import { Types } from "mongoose";
import { Server, Socket } from "socket.io";
import { Auth, User } from "src/common/decorator";
import { RoleEnum } from "src/common/enums";
import { CacheService, TokenService } from "src/common/service";
import { getAuthSocket } from "src/common/utils";
import type { HUserDocument } from "src/model";

@WebSocketGateway({
  cors: { origin: "*" },
})
export class RealtimeGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  constructor(
    private readonly tokenService: TokenService,
    private readonly redisService: CacheService,
  ) { }

  @WebSocketServer()
  server!: Server

  afterInit(server: Server) {
    console.log("Gateway is running")
  }

  async handleConnection(client: Socket) {
    try {
      console.log(`Connected ${client.id}`);

      const { user, decoded } = await this.tokenService.decodeToken({
        token: getAuthSocket(client),
      });

      client.data = { user, decoded }

      await this.redisService.addSocket(user._id, client.id)

    } catch (error: any) {
      client.emit("custom_error", error.message);
    }
  }

  async handleDisconnect(client: Socket) {
    try {
      console.log(`disconnect ${client.id}`);

      await this.redisService.removeSocket(
        client.data.user._id,
        client.id,
      );

      const connections =
        (await this.redisService.getSocket(client.data.user._id)) || []

      if (connections.length < 1) {
        this.server.emit("offline_user", {
          userId: client.data.user._id,
        });
      }
    } catch (error: any) {
      client.emit("custom_error", error.message);
    }
  }

  @Auth([RoleEnum.ADMIN])
  @SubscribeMessage("sayHi")
  sayHi(
    @User() user: HUserDocument,
    @MessageBody() body: any,
    @Ack() ack: (response: { status: string; data: string }) => void,
    @ConnectedSocket() client: Socket,
  ) {
    try {
      ack({
        status: "success",
        data: "Hello",
      });

    } catch (error: any) {
      client.emit("custom_error", error.message)
    }
  }

  changeStock(products: { productId: Types.ObjectId; stock: number }[]) {
    this.server.emit("stock", products)
  }
}