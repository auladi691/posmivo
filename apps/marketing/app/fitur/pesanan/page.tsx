import { access, pageMetadata } from '../../access';
import { Feature, featurePages } from '../../features';
import '../../features.css';

export const metadata = pageMetadata('/fitur/pesanan/', featurePages['pesanan']!);

export default function Page() {
  return <main id="utama"><Feature slug="pesanan" access={access} /></main>;
}
