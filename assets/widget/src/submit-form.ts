type FormLike = object;

type FormPrototype = {
  requestSubmit?: (this: FormLike) => void;
  submit?: (this: FormLike) => void;
};

/**
 * Submit a native form without using `form.submit`.
 * A control named `submit` (WordPress's Comment button) shadows that method.
 */
export function submitNativeForm(form: FormLike): void {
  const proto = Object.getPrototypeOf(form) as FormPrototype | null;
  if (proto && typeof proto.requestSubmit === "function") {
    proto.requestSubmit.call(form);
    return;
  }
  if (proto && typeof proto.submit === "function") {
    proto.submit.call(form);
  }
}
