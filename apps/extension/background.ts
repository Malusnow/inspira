import {
  handleContextMenuClick,
  MENU_SAVE_IMAGE,
  MENU_SAVE_QUOTE
} from "~/handlers/context-menu"
import { handleRuntimeMessage } from "~/handlers/runtime-message"
import { contextMenu, onInstalled, onRuntimeMessage } from "~/lib/browser"

const MENU_TITLE = "Add to Inspira"

onInstalled(async () => {
  await contextMenu.removeAll()
  await contextMenu.create({
    id: MENU_SAVE_QUOTE,
    title: MENU_TITLE,
    contexts: ["selection"]
  })
  await contextMenu.create({
    id: MENU_SAVE_IMAGE,
    title: MENU_TITLE,
    contexts: ["image"]
  })
})
contextMenu.onClicked(handleContextMenuClick)
onRuntimeMessage(handleRuntimeMessage)

export {}
