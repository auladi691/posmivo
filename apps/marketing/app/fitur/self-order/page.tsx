import { access, pageMetadata } from '../../access';
import { Feature, featurePages } from '../../features';
import '../../features.css';

export const metadata = pageMetadata('/fitur/self-order/', featurePages['self-order']!);

export default function Page() {
  return <main id="utama"><Feature slug="self-order" access={access} /></main>;
}
