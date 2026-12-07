import { Body, Controller, Get, Inject, Post } from "@nestjs/common";
import type {
  GetChangedFilesRequestDto,
  GetRepoStatusRequestDto,
  GetWorkspaceActivityRequestDto,
  GetWorkspaceSummaryRequestDto,
  ListReposRequestDto
} from "@skillhub/shared";

import { WorkspaceDashboardClientService } from "./workspace-dashboard-client.service";

@Controller("mcp/workspace-dashboard")
export class McpController {
  constructor(
    @Inject(WorkspaceDashboardClientService)
    private readonly workspaceDashboard: WorkspaceDashboardClientService
  ) {}

  @Get("info")
  getInfo() {
    return this.workspaceDashboard.getInfo();
  }

  @Post("list-repos")
  listRepos(@Body() body: ListReposRequestDto) {
    return this.workspaceDashboard.listRepos(body);
  }

  @Post("repo-status")
  getRepoStatus(@Body() body: GetRepoStatusRequestDto) {
    return this.workspaceDashboard.getRepoStatus(body);
  }

  @Post("changed-files")
  getChangedFiles(@Body() body: GetChangedFilesRequestDto) {
    return this.workspaceDashboard.getChangedFiles(body);
  }

  @Post("summary")
  getWorkspaceSummary(@Body() body: GetWorkspaceSummaryRequestDto) {
    return this.workspaceDashboard.getWorkspaceSummary(body);
  }

  @Post("activity")
  getWorkspaceActivity(@Body() body: GetWorkspaceActivityRequestDto) {
    return this.workspaceDashboard.getWorkspaceActivity(body);
  }
}
