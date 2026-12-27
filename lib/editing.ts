/**
 * Admin > Photos & videos runs the real site inside a frame with this name. In there nobody is
 * visiting, so nothing is counted, no tag manager loads and no cookie banner or pop-up opens.
 */
export const EDIT_FRAME = 'mr-photo-edit'
export const isEditing = () => typeof window !== 'undefined' && window.name === EDIT_FRAME && window.parent !== window
