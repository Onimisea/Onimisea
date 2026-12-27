"use client"

// How the custom blocks look and are edited inside the editor.

import { NodeViewContent, NodeViewWrapper, ReactNodeViewRenderer, type ReactNodeViewProps } from "@tiptap/react"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { NativeSelect, NativeSelectOption } from "@workspace/ui/components/native-select"
import { Textarea } from "@workspace/ui/components/textarea"
import { createContext, useContext } from "react"

import { MediaChoice } from "../media/media-choice.tsx"
import type { PickerRequest } from "../media/media-picker.tsx"
import { Thumbnail } from "../media/thumbnail.tsx"
import { Field } from "../shared/ui.tsx"
import { Callout, Gallery, ImageBlock, LinkCard, VideoBlock } from "./extensions.ts"

export const PickerContext = createContext<(request: PickerRequest) => void>(() => {})

const FRAME = "my-3 grid gap-3 rounded-2xl border p-4"

function text(props: ReactNodeViewProps, name: string, label: string, max: number, hint?: string) {
  return (
    <Field label={label} hint={hint}>
      {(id) => <Input id={id} maxLength={max} value={String(props.node.attrs[name] ?? "")} onChange={(event) => props.updateAttributes({ [name]: event.target.value })} />}
    </Field>
  )
}

function ImageView(props: ReactNodeViewProps) {
  const pick = useContext(PickerContext)
  const { mediaId, align } = props.node.attrs
  return (
    <NodeViewWrapper className={FRAME} contentEditable={false}>
      <Thumbnail id={mediaId} kind="image" name={props.node.attrs.alt ?? ""} />
      <div className="grid gap-3 sm:grid-cols-2">
        {text(props, "alt", "Description for screen readers", 300, "Needed to publish")}
        {text(props, "caption", "Caption", 500)}
        <Field label="Placement">
          {(id) => (
            <NativeSelect id={id} className="w-full" value={align ?? "wide"} onChange={(event) => props.updateAttributes({ align: event.target.value })}>
              {[["wide", "Full width"], ["left", "Left"], ["center", "Centre"], ["right", "Right"]].map(([value, label]) => <NativeSelectOption key={value} value={value}>{label}</NativeSelectOption>)}
            </NativeSelect>
          )}
        </Field>
        {text(props, "href", "Link (optional)", 2000)}
      </div>
      <Button size="sm" variant="outline" className="justify-self-start" onPress={() => pick({ title: "Replace image", kinds: ["image"], onPick: (asset) => props.updateAttributes({ mediaId: asset.id }) })}>
        Replace image
      </Button>
    </NodeViewWrapper>
  )
}

function VideoView(props: ReactNodeViewProps) {
  const pick = useContext(PickerContext)
  const { mediaId, posterId, captionsId, transcript } = props.node.attrs
  return (
    <NodeViewWrapper className={FRAME} contentEditable={false}>
      <Thumbnail id={mediaId} kind="video" name="Video" controls />
      {text(props, "caption", "Video caption", 500)}
      <div className="grid gap-3 sm:grid-cols-2">
        <MediaChoice label="Poster" kinds={["image"]} value={posterId} onChange={(id) => props.updateAttributes({ posterId: id })} />
        <MediaChoice label="Captions" kinds={["captions"]} value={captionsId} onChange={(id) => props.updateAttributes({ captionsId: id })} />
      </div>
      <Field label="Transcript">
        {(id) => <Textarea id={id} rows={3} maxLength={20000} value={transcript ?? ""} onChange={(event) => props.updateAttributes({ transcript: event.target.value })} />}
      </Field>
      <Button size="sm" variant="outline" className="justify-self-start" onPress={() => pick({ title: "Replace video", kinds: ["video"], onPick: (asset) => props.updateAttributes({ mediaId: asset.id }) })}>
        Replace video
      </Button>
    </NodeViewWrapper>
  )
}

function CalloutView(props: ReactNodeViewProps) {
  return (
    <NodeViewWrapper className={`${FRAME} border-solar-orange`}>
      <div contentEditable={false}>
        <NativeSelect size="sm" aria-label="Callout type" value={props.node.attrs.tone ?? "note"} onChange={(event) => props.updateAttributes({ tone: event.target.value })}>
          {[["note", "Note"], ["tip", "Tip"], ["info", "Information"], ["warning", "Warning"]].map(([value, label]) => <NativeSelectOption key={value} value={value}>{label}</NativeSelectOption>)}
        </NativeSelect>
      </div>
      <NodeViewContent />
    </NodeViewWrapper>
  )
}

function GalleryView({ editor, node, getPos }: ReactNodeViewProps) {
  const pick = useContext(PickerContext)
  const add = () =>
    pick({
      title: "Add to gallery",
      kinds: ["image", "video"],
      // Just inside the gallery's closing edge.
      onPick: (asset) =>
        editor.commands.insertContentAt(getPos()! + node.nodeSize - 1, { type: asset.kind, attrs: { mediaId: asset.id, alt: asset.kind === "image" ? "" : undefined } }),
    })
  return (
    <NodeViewWrapper className={FRAME}>
      <p contentEditable={false} className="text-sm font-semibold">Gallery</p>
      <NodeViewContent className="grid gap-3 md:[&>div]:grid md:[&>div]:grid-cols-2 md:[&>div]:gap-3" />
      <div contentEditable={false}>
        <Button size="sm" variant="outline" onPress={add}>Add to gallery</Button>
      </div>
    </NodeViewWrapper>
  )
}

function LinkCardView(props: ReactNodeViewProps) {
  return (
    <NodeViewWrapper className={`${FRAME} sm:grid-cols-2`} contentEditable={false}>
      {text(props, "href", "Card address", 2000, "Starts with https:// or /")}
      {text(props, "title", "Card title", 200)}
      {text(props, "description", "Card description", 300)}
    </NodeViewWrapper>
  )
}

export const blockViews = [
  Callout.extend({ addNodeView: () => ReactNodeViewRenderer(CalloutView) }),
  ImageBlock.extend({ addNodeView: () => ReactNodeViewRenderer(ImageView) }),
  VideoBlock.extend({ addNodeView: () => ReactNodeViewRenderer(VideoView) }),
  Gallery.extend({ addNodeView: () => ReactNodeViewRenderer(GalleryView) }),
  LinkCard.extend({ addNodeView: () => ReactNodeViewRenderer(LinkCardView) }),
]
