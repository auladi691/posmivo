import { access, pageMetadata } from '../../access';
import { Feature, featurePages } from '../../features';
import '../../features.css';

export const metadata = pageMetadata('/fitur/kasir/', featurePages['kasir']!);

export default function Page() {
  return <main id="utama"><Feature slug="kasir" access={access} /></main>;
}
