import { access, pageMetadata } from '../../access';
import { Feature, featurePages } from '../../features';
import '../../features.css';

export const metadata = pageMetadata('/fitur/karyawan/', featurePages['karyawan']!);

export default function Page() {
  return <main id="utama"><Feature slug="karyawan" access={access} /></main>;
}
