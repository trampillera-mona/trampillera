# AQUARELLE Workspace Manager 1.0

## Purpose

Workspace Manager lets a creator compose a personal studio from the existing AQUARELLE sections without changing the underlying project data model.

## Implemented in this release

- Dock-like workspace canvas with movable module panels.
- Resizable panels using the browser's native resize affordance.
- Minimize/restore and remove-from-workspace actions.
- Module picker and four starter layouts: Editing Desk, Director Desk, Media Manager and Compact Desk.
- Save and restore the current panel layout in browser-local storage under `aquarelle-workspaces-v1`.
- Separate browser windows for individual modules using the `aquarelle-detached` query parameter. Users can move these windows to other physical monitors.
- Existing module DOM and existing project/media storage are reused; the workspace layer does not copy or rewrite project assets.

## Current boundaries

- Layouts are browser-local; they are not synced to a server or other devices.
- Detached modules are separate same-origin browser windows, not native desktop windows. The operating system/browser controls their placement across physical monitors.
- Browser pop-up permissions may be required.
- The first release does not claim automatic physical monitor discovery, OS-level window placement, cross-device layout sync, or live multi-user collaboration.
- Module capabilities remain exactly those of the underlying module. A panel does not make an unimplemented media engine operational.

## Data and safety

- Workspace layout is stored separately from project, timeline and media data.
- Removing a panel from the workspace restores its original module section; it does not delete the module or project content.
- Clearing the workspace removes only panels from the current layout.
- Original media files are not modified by window arrangement.
- Layout persistence failure is reported to the user.

## Next increments

1. Split docking zones and tab groups.
2. Multi-window state synchronization and focus handling.
3. Workspace import/export and versioned layout migration.
4. Monitor-aware recovery when a detached window is reopened on a different display.
5. Accessibility and keyboard window management.
6. Automated browser acceptance tests for save/restore, resize, pop-out and module return.
