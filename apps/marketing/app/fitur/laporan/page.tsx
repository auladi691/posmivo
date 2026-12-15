import { access, pageMetadata } from '../../access';
import { Feature, featurePages } from '../../features';
import '../../features.css';

export const metadata = pageMetadata('/fitur/laporan/', featurePages['laporan']!);

export default function Page() {
  return <main id="utama"><Feature slug="laporan" access={access} /></main>;
}
