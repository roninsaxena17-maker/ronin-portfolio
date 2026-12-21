# Maintaining the portfolio

All website paths below are relative to `public/`. The site runs without a build step.

## Pages and navigation

- Main pages live directly in `public/`. Project details live in `projects/`.
- To add a project, add its card in `projects.html`, create a detail page in `projects/` and register it in the same order in `scripts/console.js`. The filters, palette and terminal share that list.
- Update both desktop and mobile navigation when adding pages. Detail pages use `../` to reach the site root.
- Shared colours and layout live in `styles/style.css`. Motion, terminal and lab styles have separate files in `styles/`.
- Update the résumé at `assets/resume/Ronin-Saxena.pdf`. Check personal information before publishing assets.
- For a release, test the mobile menu, keyboard shortcuts, gallery, experiment links and résumé download. Vercel serves the public directory on a push to main.

## Interactive processor

Hover over the processor, tap it on a touchscreen, or focus it with Tab and press Enter or Space. Escape closes it. The board, glass, casing and RS artwork are drawn in scripts/processor.js. The rest and lift positions are in styles/motion.css. The original processor.webp is kept as the fallback. Enabling reduced motion in the operating system makes state changes immediate.

## Ronin OS

Press Cmd/Ctrl + K or use the search button. Open the bottom-right terminal and enter help for commands. The terminal uses a fixed set of portfolio actions. Sound starts off. The sound button saves your preference in browser storage when available.

Edit the Currently section in index.html. Category IDs in scripts/console.js match the order of the filters. Keep the project list in the same order as projects.html. Deploy all files at the domain root so nested error pages can locate the shared assets.

## Engineering Lab

Open lab.html. Use the terminal commands lab, pid, neural, cad, steering, perceptron, models, gallery or github stats. The two LLM cards link to the existing live tools. All other experiments run in the browser. The CAD workspace downloads Three.js 0.170.0 and OrbitControls from jsDelivr on demand and requires WebGL 2. Use a static HTTP preview for external model files. No credentials are needed for the lab.

- Try the oval at the default gains, then switch to No PID and press Start again. Select Custom and draw a continuous path from the desired starting point.
- Try XOR with no hidden layers, then with one five-unit tanh layer. Train to 1,200 epochs in each case. The network uses a reproducible initialisation, sigmoid output and full-batch mean squared error. The step controls inspect a single sample.
- All simulator measurements are computed in-browser. These are educational models, not physical test results. PID time is measured in control ticks. The steering angle is the bicycle model angle at the midpoint of the front axle.
- scripts/activity.js requests public profile, repository and event data from GitHub and the past year of contributions from github-contributions-api.jogruber.de. Successful responses are cached for one hour, then retained for offline use. Stars cover the most recently updated 100 repositories at most. Changing usernames also requires changing the cached profile key in scripts/console.js.

## Replace a model

The asset keys are hazardscout, autonomous-car, line-follower and robosoccer. Put a web-ready assembly in assets/models/<key>/ and edit the corresponding entry at the top of scripts/lab/cad.js. Prefer uncompressed GLB with named groups. Include sidecar files for glTF. OBJ loads geometry without MTL. A single STL is one mesh. Export STEP or Fusion designs offline first.

Example model entry

    'autonomous-car': {
      title: 'Autonomous Car',
      file: 'vehicle.glb',
      notes: 'Add verified information here.',
      parts: {
        LeftWheel: {name:'Left wheel', category:'Drive', offset:[-0.08,0,0],
                    description:'Driven wheel', color:'#234567'}
      }
    }

Use a named top-level child per moving assembly under a common root. Nested children stay with their parent. Offsets use the parent coordinate system in model units. Y points up in the viewer and front faces −Z. Unlisted imported groups remain fixed. Use a zero offset for the chassis. Keep the organisation of the original design files outside the deployment folder.

The two assembly.js files contain indexed triangle data from MAIN CHASSIS ASSEMBLY.stl and LFR Assembly.stl. They preserve the source triangles and relative positions, centred and rotated for the viewer. STL has no reliable hierarchy or material metadata. Shell groupings, labels, colours and separation paths are visual estimates. Override them using the displayed group names as keys in parts. For exact separation use a named GLB with individual parts. The other two models are procedural illustrations.

## Add media

Use assets/media/<key>/ with the four keys above or llm-pipeline and llm-playground. Add objects to the matching array in scripts/media.js. Entries use paths relative to that folder. Small thumbnail files are optional. Examples

    {file:'build.webp',type:'image',title:'Assembly',caption:'Add context',alt:'Describe the build',thumbnail:'thumb.jpg'}
    {file:'test.mp4',type:'video',title:'Testing',caption:'Describe the test',alt:'Describe the video',thumbnail:'poster.jpg'}
    {file:'cad.webp',second:'build.webp',type:'compare',title:'CAD vs build',caption:'Drag to compare',alt:'CAD view',secondAlt:'Physical build'}

Use matching camera angles and image dimensions for comparisons. The same format works for before and after. Empty arrays hide the gallery. The original concept illustrations remain in place. Check permissions and remove private information from media before public deployment.

## Recruiter profile, themes and sharing

Keep recruiter.html and the homepage highlights in sync with the projects and competition results. The recruiter profile also has a print layout.

The theme follows the system until a visitor chooses light or dark. Shift-click the theme button or choose System in the command palette to follow the device again. The early theme script reads the rs-theme preference before styles load. Shared overrides live in styles/showcase.css.

The social image is assets/images/og-preview.png (1200 × 630). Keep canonical, Open Graph and Twitter metadata in the HTML of each page. If the production domain changes, update the absolute URLs across all pages.

Project previews use lightweight illustrative layers from scripts/showcase.js. The detailed CAD models remain in the engineering lab. Test certificate zoom, keyboard navigation and the original download after changing achievement media.
