import { access, pageMetadata } from '../../access';
import { Feature, featurePages } from '../../features';
import '../../features.css';

export const metadata = pageMetadata('/fitur/shift/', featurePages['shift']!);

export default function Page() {
  return <main id="utama"><Feature slug="shift" access={access} /></main>;
}
