import { apiText } from '@/api/authorized';
import { shareCsv } from '@/shareCsv';
import { useAction } from '@/useAction';

import { Button } from './Button';
import { ErrorText } from './ErrorText';

// Excel needs this mark to read letters such as é correctly.
const UTF8_MARK = '\uFEFF';

export function ExportButton({ days }: { days: number }) {
  const { busy, error, run } = useAction();
  const share = async () => {
    const csv = await apiText(`/alerts/export?days=${days}`);
    await shareCsv(`alerts-${days}-days.csv`, UTF8_MARK + csv);
  };
  return (
    <>
      <Button
        label={`Export alerts (${days} days)`}
        variant="outline"
        busy={busy}
        onPress={() => run(share)}
      />
      <ErrorText message={error} />
    </>
  );
}
