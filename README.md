# Ronin Saxena | Engineering portfolio

## Preview on your Mac

1. Extract the ZIP. In VS Code, choose File → Open Folder and select the folder containing index.html.
2. Right-click index.html in the Explorer and choose Reveal in Finder. Double-click it in Finder to open your browser.
3. Edit a heading in VS Code, press Command-S, then refresh the browser with Command-R. No build or installation is required.

## Personalise the site

- Edit the colours at the top of style.css. Every page uses this stylesheet. Interaction styles are in motion.css and shared motion is in motion.js.
- In about.html, replace the SVG inside the portrait div with an image such as `<img src="assets/images/portrait.webp" alt="Ronin Saxena">`.
- The illustrations in assets/images are generated concepts. Files 0 through 3 represent HazardScout, the autonomous car, the line follower and RoboSoccer respectively. To use your photos, replace each file with a WebP with the same name. Update the alt text and captions in projects/ and remove the concept notices when appropriate.
- Replace assets/resume/Ronin-Saxena.pdf with an updated PDF using the same name. Check the PDF for private details before you publish.
- To change your GitHub profile or email address, update the links on both index.html and contact.html.
- Put repository and demo links on the matching detail page below its project notes. Use an anchor with class="btn" and the full URL. Keep links outside the project cards because the entire card opens its detail page.
- To add a project, duplicate an article in projects.html and a file in projects/. Change the title, description, links, image, copy and next-project navigation. The ../ in a detail page means go up one directory. Edit index.html separately to feature the project.
- If you change the menu, update both nav sections on each page.

## Review before publishing

Confirm your skills, project status, internship availability and résumé. Check the menu at phone width and desktop width, then follow each project link. Use Tab and Enter to check navigation. Confirm your LinkedIn opens and both résumé buttons download the PDF.

## Publish on GitHub Pages

1. Create a GitHub repository. For a free personal account, use a public repository only if you are ready to share its contents.
2. Upload the extracted HTML files, all CSS and JS files, rs.svg, assets and projects directly to the repository root. Keep the folder structure intact. The homepage must be at the root of the main branch. You can leave this guide out.
3. Commit the upload. Open Settings → Pages. Under Build and deployment, select Deploy from a branch, then main and /(root). Save.
4. When the deployment finishes, open Visit site on the Pages settings screen. Check navigation and the PDF again. Future commits to main update the site.

[GitHub Pages documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)


## Interactive processor

Hover over the processor, tap it on a touchscreen, or focus it with Tab and press Enter or Space. Escape closes it. The board, glass, casing and RS artwork are drawn in processor.js. The rest and lift positions are in motion.css. The original processor.webp is kept as the fallback. Enabling reduced motion in the operating system makes state changes immediate.

## Static deployment

Upload the extracted folder containing index.html, all stylesheets, scripts, rs.svg, 404.html, assets and projects to Vercel. Use the Other preset with no build command. The résumé contains personal contact details.

## Ronin OS

Press Cmd/Ctrl + K or use the search button. Open the bottom-right terminal and enter help for commands. The terminal uses a fixed set of portfolio actions. Sound starts off. The sound button saves your preference in browser storage when available.

Edit the Currently section in index.html. Category IDs in console.js match the order of the filters. Keep the project list in the same order as projects.html. Deploy all files at the domain root so nested error pages can locate the shared assets.

## Engineering Lab

Open lab.html. Use the terminal commands lab, pid, neural, cad, steering, perceptron, models, gallery or github stats. The two LLM cards link to the existing live tools. All other experiments run in the browser. The CAD workspace downloads Three.js 0.170.0 and OrbitControls from jsDelivr on demand and requires WebGL 2. Use a static HTTP preview for external model files. No credentials are needed for the lab.

- Try the oval at the default gains, then switch to No PID and press Start again. Select Custom and draw a continuous path from the desired starting point.
- Try XOR with no hidden layers, then with one five-unit tanh layer. Train to 1,200 epochs in each case. The network uses a reproducible initialisation, sigmoid output and full-batch mean squared error. The step controls inspect a single sample.
- All simulator measurements are computed in-browser. These are educational models, not physical test results. PID time is measured in control ticks. The steering angle is the bicycle model angle at the midpoint of the front axle.
- activity.js requests public profile, repository and event data from GitHub and the past year of contributions from github-contributions-api.jogruber.de. Successful responses are cached for one hour, then retained for offline use. Stars cover the most recently updated 100 repositories at most. Changing usernames also requires changing the cached profile key in console.js.

## Replace a model

The asset keys are hazardscout, autonomous-car, line-follower and robosoccer. Put a web-ready assembly in assets/models/<key>/ and edit the corresponding entry at the top of cad.js. Prefer uncompressed GLB with named groups. Include sidecar files for glTF. OBJ loads geometry without MTL. A single STL is one mesh. Export STEP or Fusion designs offline first.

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

Use assets/media/<key>/ with the four keys above or llm-pipeline and llm-playground. Add objects to the matching array in media.js. Entries use paths relative to that folder. Small thumbnail files are optional. Examples

    {file:'build.webp',type:'image',title:'Assembly',caption:'Add context',alt:'Describe the build',thumbnail:'thumb.jpg'}
    {file:'test.mp4',type:'video',title:'Testing',caption:'Describe the test',alt:'Describe the video',thumbnail:'poster.jpg'}
    {file:'cad.webp',second:'build.webp',type:'compare',title:'CAD vs build',caption:'Drag to compare',alt:'CAD view',secondAlt:'Physical build'}

Use matching camera angles and image dimensions for comparisons. The same format works for before and after. Empty arrays hide the gallery. The original concept illustrations remain in place. Check permissions and remove private information from media before public deployment.

