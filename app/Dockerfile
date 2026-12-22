FROM node:22-alpine
ENV NODE_ENV=production PORT=3000
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev --no-audit --no-fund
COPY . .
RUN test -s public/capital/index.html
RUN npm run check:nyonya
RUN node --check server.js && node --check replicate-wan22.js && node --check niftyvid-router.js && node --check public/magolamaq-lab/app.js && node --check public/magolamaq-lab/model-center.js && node --check public/magolamaq-lab/video-desk.js && node --check public/magolamaq-lab/wan-fast.js && node --check public/magolamaq-lab/wan21.js && node --check public/aquarella/studio.js && node --test scripts/magolamaq-ui-contract.test.mjs && node --test scripts/aquarella-studio-contract.test.mjs
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 CMD node -e "const p=process.env.PORT||3000;fetch('http://127.0.0.1:'+p+'/ready').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["npm","start"]
