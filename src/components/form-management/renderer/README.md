# Shared form rendering

Use `FormRenderer` for form previews and evaluation screens. It includes the
`FormSurface` canvas used by the builder preview: a theme-aware background,
responsive padding, and a centered reading column (`FORM_READING_WIDTH`) shared
by previews and the evaluation page, so both look the same. Pass
`surfaceProps.maxWidth: 'none'` to fill the parent instead. Avoid adding another width or padding wrapper around it.

```tsx
<FormRenderer
  draft={draft}
  formData={answers}
  onChange={setAnswers}
/>
```

Optional per-page customization is merged after the defaults:

```tsx
<FormRenderer
  draft={draft}
  formData={answers}
  onChange={setAnswers}
  readOnly
  surfaceProps={{
    maxWidth: 800, // optional; defaults to FORM_READING_WIDTH
    sx: { borderRadius: 3 }, // outer background and spacing
    contentSx: { width: '100%' }, // centered content wrapper
  }}
  styles={{
    header: { borderRadius: 2 },
    section: { borderRadius: 2 },
    question: { py: 2 },
  }}
  beforeForm={<Alert severity="info">Read-only preview</Alert>}
  afterForm={<Typography variant="caption">Additional instructions</Typography>}
/>
```

All style overrides accept MUI `SxProps<Theme>` (objects, callbacks, or arrays).
`showHeader` defaults to true. `showProgress` defaults to `!readOnly` and is shown
inside the header; hiding the header also hides progress. Read-only mode keeps
inputs read-only and disables live validation regardless of progress visibility.
`beforeForm` and `afterForm` render inside the shared reading area.

`FormSurface` can also be used directly for matching loading/empty layouts.
Keep schema conversion, conditional answers, validation, and widgets in the
renderer rather than duplicating them in individual pages.
