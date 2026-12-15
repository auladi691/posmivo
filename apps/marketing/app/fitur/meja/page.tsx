import { access, pageMetadata } from '../../access';
import { Feature, featurePages } from '../../features';
import '../../features.css';

export const metadata = pageMetadata('/fitur/meja/', featurePages['meja']!);

export default function Page() {
  return <main id="utama"><Feature slug="meja" access={access} /></main>;
}
