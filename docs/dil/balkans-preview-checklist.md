# DIL Balkans recovery preview

This branch is an isolated Render pull-request preview of the current DIL static site.
It does not merge into the deployed branch and does not change the production service.

## Baseline acceptance checks

- [ ] Global DIL remains the global international desk.
- [ ] `/balkans/` loads as a separate regional desk.
- [ ] Overview, Latest News, Regions, Topics, Analysis, Research Sources,
      Industry & Projects, Geographic Desk, and Verification are present.
- [ ] Country, topic, source-language, and search filters work together.
- [ ] Editorial starter dossiers remain visible when the public editorial API is empty.
- [ ] Every image retains its source, credit, license, and contextual-use note.
- [ ] Each news card opens its full dossier in a separate tab.
- [ ] `/article/` renders the large hero image and source/verification sections.
- [ ] The monitor-only feed remains separate from the public editorial feed.
- [ ] Draft and unverified records are never automatically published.

## Test boundary

The preview reuses the existing read-only public editorial and monitoring APIs.
It must not approve sources, publish drafts, alter the production database,
or write to production editorial records.
