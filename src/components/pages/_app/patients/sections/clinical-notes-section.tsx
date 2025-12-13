import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { type PatientsHook } from '@/hooks/pages/_app/patients/patients';
import { cn } from '@/utils/common';

interface ClinicalNotesSectionProps {
  patients: PatientsHook;
}

interface ClinicalNotesSectionComponentProps {
  props: ClinicalNotesSectionProps;
}

export function ClinicalNotesSection(props: ClinicalNotesSectionComponentProps) {
  const patients = props.props.patients;
  const dialog = patients.notes.dialog;
  const form = dialog.form;
  return (
    <div className="flex flex-col gap-y-3">
      <div className="flex items-center justify-between">
        <div className="flex flex-col gap-y-1">
          <p className="text-base font-semibold text-text-primary">الملاحظات السريرية</p>
          <p className="text-xs text-text-secondary">{patients.notes.items.length} ملاحظة</p>
        </div>
        <Dialog open={dialog.open} onOpenChange={dialog.setOpen}>
          <DialogTrigger asChild>
            <Button variant="primary" className="rounded-full h-10 px-4">
              إضافة ملاحظة
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>ملاحظة جديدة</DialogTitle>
            </DialogHeader>
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <Label htmlFor="note-title">العنوان</Label>
                <Input
                  id="note-title"
                  value={form.title}
                  onChange={(event) =>
                    dialog.onChange('title', event.target.value)
                  }
                  placeholder="ملخص سريع للملاحظة"
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor="note-body">المحتوى</Label>
                <Textarea
                  id="note-body"
                  value={form.body}
                  onChange={(event) =>
                    dialog.onChange('body', event.target.value)
                  }
                  placeholder="أدخل تفاصيل الملاحظة"
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor="note-tags">الوسوم</Label>
                <Input
                  id="note-tags"
                  value={form.tags}
                  onChange={(event) =>
                    dialog.onChange('tags', event.target.value)
                  }
                  placeholder="مثال: متابعة، أشعة"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="primary" className="rounded-full px-4" onClick={dialog.onSubmit}>
                حفظ الملاحظة
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
      <Card className="p-4 gap-y-3">
        <div className="flex flex-col gap-y-2 max-h-[520px] overflow-y-auto hide-scrollbar">
          {patients.notes.items.map((note) => (
            <div
              key={note.id}
              className="flex flex-col gap-y-2 rounded-lg border border-border-default/70 bg-background-base px-3 py-3"
            >
              <div className="flex items-start gap-2">
                <div className="flex flex-col gap-y-0.5">
                  <p className="text-sm font-semibold text-text-primary">{note.title}</p>
                  <p className="text-xs text-text-secondary">{note.createdLabel}</p>
                </div>
                <div className="ms-auto text-right">
                  <p className="text-xs text-text-secondary">{note.authorName}</p>
                  <p className="text-xs text-text-secondary">{note.authorRole}</p>
                </div>
              </div>
              <p className="text-sm text-text-primary leading-6">{note.body}</p>
              <div className="flex flex-wrap gap-2">
                {note.tags.map((tag) => (
                  <span
                    key={tag}
                    className={cn(
                      'rounded-full px-3 py-1 text-xs',
                      patients.toneBadgeClasses.info
                    )}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          ))}
          {!patients.notes.items.length && (
            <p className="text-xs text-text-secondary">لا توجد ملاحظات بعد.</p>
          )}
        </div>
      </Card>
    </div>
  );
}

