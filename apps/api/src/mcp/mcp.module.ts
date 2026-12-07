import { Module } from "@nestjs/common";

import { McpController } from "./mcp.controller";
import { WorkspaceDashboardClientService } from "./workspace-dashboard-client.service";

@Module({
  controllers: [McpController],
  providers: [WorkspaceDashboardClientService],
  exports: [WorkspaceDashboardClientService]
})
export class McpModule {}
