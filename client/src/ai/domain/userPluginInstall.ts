import type {BasicIdMetadata, IdValueMetadata, NameValueEnumMetadata} from '../../commons'
import type {McpPackageEntity} from './mcp.ts'
import type {SkillPackageEntity} from './skill.ts'
import type {ExecutionChannel} from '../enumerate.ts'

export interface PluginInstallMetadata extends BasicIdMetadata<string> {
    creationTime?: number
    packageId: number,
    type: NameValueEnumMetadata<string> | string
    scope: NameValueEnumMetadata<number> | number
    ownership?: NameValueEnumMetadata<number> | number
    metadata: AbstractUserPluginInstallSource
}

export interface PluginInstallStatusMetadata {
    exception?: string
    status: NameValueEnumMetadata<number> | number
    enabled: NameValueEnumMetadata<number> | number
}

export interface UserPluginInstallMetadata extends PluginInstallMetadata, PluginInstallStatusMetadata  {

}

export interface AbstractUserPluginInstallSource {

}

export interface UserUpdatePolicyPluginInstallMetadata extends AbstractUserPluginInstallSource {
    releaseVersion: string
    contentHash: string
    updatePolicy: NameValueEnumMetadata<number> | number
}

export interface UserPluginRequestBody extends UserPluginInstallMetadata {
    workspaces: BasicPluginWorkspaceMetadata[]
}

export interface UserMcpPluginInstallMetadata extends AbstractUserPluginInstallSource {
    authMode: NameValueEnumMetadata<number> | number
    config: IdValueMetadata<string, string | string[] | undefined>[]
}

export interface OrderUserPluginInstall {
    install: UserPluginInstallMetadata
    order:number
}

export interface UserPluginInstallResponseBody extends OrderUserPluginInstall{
    pluginPackage: McpPackageEntity | SkillPackageEntity
}

export interface BasicPluginWorkspaceMetadata extends IdValueMetadata<string, ExecutionChannel, AbstractUserPluginInstallSource>, PluginInstallStatusMetadata {

}

export interface AiUserPluginInstallEntity extends UserPluginInstallMetadata {
    version: number;
    principal: string;
    tenantId: string;
}

export interface WorkspacePluginInstallMetadata extends UserPluginInstallMetadata {
    executeChannel: NameValueEnumMetadata<number> | number
}

export interface WorkspacePluginInstallEntity extends PluginInstallMetadata {
    workspaces?: BasicPluginWorkspaceMetadata[]
}

export type UserPluginInstallSource = BasicPluginWorkspaceMetadata | UserPluginInstallMetadata