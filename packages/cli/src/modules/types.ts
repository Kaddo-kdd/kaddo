export type ModuleFile = {
  path: string      // relative to project root
  content: string
}

export type ModuleWorkItemType = {
  name: string
  knowledgeLevel: 'K0' | 'K1' | 'K2' | 'K3' | 'K4'
  description: string
  questions: {
    id: string
    prompt: string
    placeholder: string
    frontMatterField: string
    required: boolean
  }[]
  qualityGate: string[]
  extraFrontMatter?: Record<string, unknown>
}

export type KaddoModule = {
  name: string
  description: string
  dirs: string[]
  files: ModuleFile[]
  workItemTypes: ModuleWorkItemType[]
  configKey: string
}

/** A module definition with configKey optional — it is derived from `name` by defineModule. */
export type ModuleDefinition = Omit<KaddoModule, 'configKey'> & { configKey?: string }

/**
 * Build a KaddoModule from a definition, deriving `configKey` from `name`
 * (`module_<name with - replaced by _>`) unless given explicitly (MAINT-C8).
 * Removes the repeated configKey line from every module file.
 */
export function defineModule(def: ModuleDefinition): KaddoModule {
  return { ...def, configKey: def.configKey ?? `module_${def.name.replaceAll('-', '_')}` }
}
