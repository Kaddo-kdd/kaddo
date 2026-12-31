import { getWorkItemCollaboration, getInitiativeCollaboration, getEpicCollaboration, getPlanCollaboration, WorkItemNotFoundError } from '@kaddo/cli/core'
import type { ToolResult } from './tools.js'

/** Bounded, read-only evidence. It never changes responsibility or Git state. */
export async function getWorkItemCollaborationTool(root: string, id: string): Promise<ToolResult> {
  try {
    return { ok: true, data: await getWorkItemCollaboration(root, id) }
  } catch (err) {
    let message: string
    if (err instanceof WorkItemNotFoundError) message = err.message
    else if (err instanceof Error) message = err.message
    else message = String(err)
    return { ok: false, message }
  }
}

export async function getPlanningCollaborationTool(root: string, kind: 'initiative' | 'epic' | 'plan', id: string): Promise<ToolResult> {
  try {
    let data
    if (kind === 'initiative') data = await getInitiativeCollaboration(root, id)
    else if (kind === 'epic') data = await getEpicCollaboration(root, id)
    else data = await getPlanCollaboration(root, id)
    return { ok: true, data }
  } catch (err) { return { ok: false, message: err instanceof Error ? err.message : String(err) } }
}
