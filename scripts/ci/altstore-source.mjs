import { readFileSync, statSync, writeFileSync } from 'node:fs';

const [ipaPath, metaPath, outPath] = process.argv.slice(2);
const { repo, tag, version, build, minOS } = JSON.parse(readFileSync(metaPath, 'utf8'));
const base = `https://github.com/${repo}/releases/download/${tag}`;
const iconURL = `${base}/icon.png`;
const downloadURL = `${base}/Kismo.ipa`;
const size = statSync(ipaPath).size;
const date = new Date().toISOString();
const about = 'Kismo — mobile app prototype. Private project. All rights reserved.';

const source = {
  name: 'Kismo',
  identifier: 'app.kismo.source',
  subtitle: 'Prototype builds',
  description: about,
  iconURL,
  website: `https://github.com/${repo}`,
  tintColor: '#C8FF00',
  apps: [
    {
      name: 'Kismo',
      bundleIdentifier: 'app.kismo.demo',
      developerName: 'Kismo',
      subtitle: 'Prototype',
      localizedDescription: about,
      iconURL,
      tintColor: '#C8FF00',
      category: 'other',
      version,
      versionDate: date,
      downloadURL,
      size,
      versions: [
        {
          version,
          buildVersion: String(build),
          date,
          localizedDescription: `Build ${build}`,
          downloadURL,
          size,
          minOSVersion: minOS,
        },
      ],
      appPermissions: {
        entitlements: [],
        privacy: {
          NSLocationWhenInUseUsageDescription:
            'We use your location once to show prices in your currency.',
          NSPhotoLibraryUsageDescription: 'Pick photos of the item you want to show.',
        },
      },
    },
  ],
  news: [],
};

writeFileSync(outPath, `${JSON.stringify(source, null, 2)}\n`);
console.log(`Wrote ${outPath} for ${version} (${size} bytes)`);
