import { access, pageMetadata } from '../../access';
import { Feature, featurePages } from '../../features';
import '../../features.css';

export const metadata = pageMetadata('/fitur/stok/', featurePages['stok']!);

export default function Page() {
  return <main id="utama"><Feature slug="stok" access={access} /></main>;
}
