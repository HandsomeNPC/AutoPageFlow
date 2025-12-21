/**
 * Configuration for MaxKB platform client
 * Extends base client config with MaxKB-specific settings
 */

import type {IClientConfig} from '../clientConfig'
import {ClientType} from '../clientConfig'

/**
 * MaxKB client configuration
 * Supports communication with MaxKB platform
 */
export interface MaxkbClientConfig extends IClientConfig {
    type: ClientType.MAXKB

    /**
     * MaxKB platform base URL
     * Example: https://maxkb.example.com
     */
    baseUrl: string

    /**
     * API authentication key for MaxKB platform
     */
    apiKey: string

    /**
     * Application ID in MaxKB platform
     */
    applicationId: string
}

/**
 * Default configuration for MaxKB client
 */
export const defaultMaxkbClientConfig: MaxkbClientConfig = {
    type: ClientType.MAXKB,
    baseUrl: '',
    apiKey: '',
    applicationId: ''
}
