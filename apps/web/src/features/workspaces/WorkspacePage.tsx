import { useRef } from "react"
import { useOutletContext } from "react-router-dom"

import type { AppShellOutletContext } from "../../app/AppShell"
import { ConfirmDialog } from "../../components/ConfirmDialog"
import { useReplayEntryAnimation } from "../../hooks/useReplayEntryAnimation"
import { InspirationDetail } from "../inspirations/detail/InspirationDetail"
import { useWorkspacePage } from "./useWorkspacePage"
import { WorkspaceAssignmentButton } from "./WorkspaceAssignment"
import { WorkspaceFlow } from "./WorkspaceFlow"
import { WorkspaceNameDialog } from "./WorkspaceNameDialog"
import { WorkspaceOverview } from "./WorkspaceOverview"

export function WorkspacePage() {
  const page = useWorkspacePage()
  const { openNoteOverlay } = useOutletContext<AppShellOutletContext>()
  const flowTransitionRef = useRef<HTMLDivElement>(null)
  useReplayEntryAnimation(
    flowTransitionRef,
    "page-transition",
    page.selectedWorkspaceId ?? "overview"
  )

  return (
    <section className="mx-auto min-h-[calc(100svh-84px)] w-full max-w-[1280px] px-5 pb-14 pt-10 sm:px-8 lg:px-12">
      <div ref={flowTransitionRef} className="page-transition">
        {page.selectedWorkspaceId ? (
          <WorkspaceFlow
            workspace={page.feed.workspace}
            onBack={page.back}
            onOpenNote={(note) => page.openDetail(note.id)}
            onEditNote={openNoteOverlay}
            onRequestRemoveItem={(note) => page.requestRemoveItem(note.id)}
            onRequestDeleteItem={(note) => page.requestDeleteItem(note.id)}
            canLoadMore={page.feed.canLoadMore}
            isLoadingMore={page.feed.isLoadingMore}
            onLoadMore={page.feed.loadMore}
          />
        ) : (
          <WorkspaceOverview
            workspaces={page.workspaces ?? []}
            onCreate={page.openCreate}
            onOpenWorkspace={page.openWorkspace}
            onRename={page.openRename}
            onRequestDelete={page.requestDeleteWorkspace}
          />
        )}
      </div>
      <WorkspaceNameDialog
        {...page.createDialog}
        title="创建新工作区"
        description="工作区是一组灵感的集合，可直接添加，或从 All 里挑选卡片加入。"
        placeholder="为工作区取个名字"
        submitText="创建"
        pendingText="创建中…"
      />
      <WorkspaceNameDialog
        {...page.renameDialog}
        title="重命名工作区"
        placeholder="工作区名称"
        submitText="保存"
        pendingText="保存中…"
      />
      <ConfirmDialog
        {...page.deleteWorkspaceDialog}
        title="删除这个工作区？"
        description="只删除工作区，不会删除工作区里的灵感。"
        confirmText="删除"
        cancelText="取消"
        intent="danger"
      />
      <ConfirmDialog
        {...page.removeItemDialog}
        title="把这张卡片移出工作区？"
        description="只会解除工作区归属，灵感本身仍保留在 All。"
        confirmText="移出"
        cancelText="取消"
        intent="danger"
      />
      <ConfirmDialog
        {...page.deleteItemDialog}
        title="删除这张卡片？"
        description="删除后不可恢复，不会再出现在 All 里。"
        confirmText="删除"
        cancelText="取消"
        intent="danger"
      />
      {page.selectedNoteId ? (
        <InspirationDetail
          key={page.selectedNoteId}
          inspirationId={page.selectedNoteId}
          onClose={page.closeDetail}
          renderWorkspaceAction={(note) => (
            <WorkspaceAssignmentButton note={note} />
          )}
        />
      ) : null}
    </section>
  )
}
