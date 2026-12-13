import { useConvex } from "convex/react"
import { useState } from "react"
import { MessagePlugin } from "tdesign-react"

import { useAsyncAction } from "../../hooks/useAsyncAction"
import { useInspirationDeletion } from "../inspirations/useInspirationDeletion"
import {
  useWorkspaceDetailData,
  useWorkspaceOverviewData
} from "./useWorkspaces"
import {
  createWorkspace,
  removeWorkspace,
  removeWorkspaceItem,
  updateWorkspace
} from "./workspaceService"

export function useWorkspacePage() {
  const client = useConvex()
  const workspaces = useWorkspaceOverviewData()
  const action = useAsyncAction<
    "create" | "rename" | "delete-workspace" | "remove-item"
  >()
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string | null>(
    null
  )
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null)
  const feed = useWorkspaceDetailData(selectedWorkspaceId)
  const [isCreateOpen, setCreateOpen] = useState(false)
  const [createError, setCreateError] = useState<string>()
  const [renameError, setRenameError] = useState<string>()
  const [renameId, setRenameId] = useState<string | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [removeId, setRemoveId] = useState<string | null>(null)
  const deletion = useInspirationDeletion()
  // 两种操作共用页面入口，需互斥，避免请求期间切换确认目标。
  const isBusy = () => action.isRunning() || deletion.isRunning()
  const workspaceNames = workspaces?.map((workspace) => workspace.name) ?? []
  const renameName =
    workspaces?.find((workspace) => workspace.id === renameId)?.name ?? ""

  async function create(name: string) {
    if (deletion.isRunning()) return
    const result = await action.run("create", () => {
      setCreateError(undefined)
      return createWorkspace(client, name)
    })
    if (!result) return
    if (!result.ok) {
      setCreateError(result.message)
      return
    }
    setCreateOpen(false)
    setSelectedWorkspaceId(result.value)
    void MessagePlugin.success({
      content: "工作区已创建",
      placement: "bottom-right"
    })
  }

  async function rename(name: string) {
    if (!renameId || deletion.isRunning()) return
    const result = await action.run("rename", () => {
      setRenameError(undefined)
      return updateWorkspace(client, { id: renameId, name })
    })
    if (!result) return
    if (!result.ok) {
      setRenameError(result.message)
      return
    }
    setRenameId(null)
    void MessagePlugin.success({
      content: "工作区已重命名",
      placement: "bottom-right"
    })
  }

  async function confirmDeleteWorkspace() {
    if (!deleteId || deletion.isRunning()) return
    const result = await action.run("delete-workspace", () =>
      removeWorkspace(client, deleteId)
    )
    if (!result) return
    if (!result.ok) {
      void MessagePlugin.error({
        content: result.message,
        placement: "bottom-right"
      })
      return
    }
    if (selectedWorkspaceId === deleteId) {
      setSelectedWorkspaceId(null)
      setSelectedNoteId(null)
    }
    setDeleteId(null)
    void MessagePlugin.success({
      content: "工作区已删除",
      placement: "bottom-right"
    })
  }

  async function confirmRemoveItem() {
    if (!removeId || !selectedWorkspaceId || deletion.isRunning()) return
    const result = await action.run("remove-item", () =>
      removeWorkspaceItem(client, selectedWorkspaceId, removeId)
    )
    if (!result) return
    if (!result.ok) {
      void MessagePlugin.error({
        content: result.message,
        placement: "bottom-right"
      })
      return
    }
    setRemoveId(null)
    void MessagePlugin.success({
      content: "已从工作区移除",
      placement: "bottom-right"
    })
  }

  function openWorkspace(id: string) {
    if (!isBusy()) setSelectedWorkspaceId(id)
  }
  function back() {
    if (isBusy()) return
    setSelectedWorkspaceId(null)
    setSelectedNoteId(null)
  }
  function openCreate() {
    if (isBusy()) return
    setCreateError(undefined)
    setCreateOpen(true)
  }
  function openRename(id: string) {
    if (isBusy()) return
    setRenameError(undefined)
    setRenameId(id)
  }
  function cancelCreate() {
    if (isBusy()) return
    setCreateError(undefined)
    setCreateOpen(false)
  }
  function cancelRename() {
    if (isBusy()) return
    setRenameError(undefined)
    setRenameId(null)
  }

  return {
    workspaces,
    selectedWorkspaceId,
    selectedNoteId,
    feed,
    openWorkspace,
    back,
    openDetail: (id: string) => setSelectedNoteId(id),
    closeDetail: () => setSelectedNoteId(null),
    openCreate,
    openRename,
    requestDeleteWorkspace: (id: string) => {
      if (!isBusy()) setDeleteId(id)
    },
    requestRemoveItem: (id: string) => {
      if (!isBusy()) setRemoveId(id)
    },
    requestDeleteItem: (id: string) => {
      if (!isBusy()) deletion.requestDelete(id)
    },
    createDialog: {
      visible: isCreateOpen,
      existingNames: workspaceNames,
      error: createError,
      isLoading: action.pendingAction === "create",
      onChange: () => setCreateError(undefined),
      onCancel: cancelCreate,
      onSubmit: create
    },
    renameDialog: {
      visible: renameId !== null,
      initialName: renameName,
      currentName: renameName,
      existingNames:
        workspaces
          ?.filter((workspace) => workspace.id !== renameId)
          .map((workspace) => workspace.name) ?? [],
      error: renameError,
      isLoading: action.pendingAction === "rename",
      onChange: () => setRenameError(undefined),
      onCancel: cancelRename,
      onSubmit: rename
    },
    deleteWorkspaceDialog: {
      visible: deleteId !== null,
      isLoading: action.pendingAction === "delete-workspace",
      onCancel: () => {
        if (!isBusy()) setDeleteId(null)
      },
      onConfirm: () => void confirmDeleteWorkspace()
    },
    removeItemDialog: {
      visible: removeId !== null,
      isLoading: action.pendingAction === "remove-item",
      onCancel: () => {
        if (!isBusy()) setRemoveId(null)
      },
      onConfirm: () => void confirmRemoveItem()
    },
    deleteItemDialog: {
      visible: deletion.pendingId !== null,
      isLoading: deletion.isDeleting,
      onCancel: deletion.cancel,
      onConfirm: () => {
        if (!action.isRunning()) void deletion.confirm()
      }
    }
  }
}
