import 'reflect-metadata';

const DOCUMENT_NAME_KEY = Symbol.for('gemini:documentName');

export function DocumentName(name: string): ClassDecorator {
  return (target) => {
    Reflect.defineMetadata(DOCUMENT_NAME_KEY, name, target);
  };
}

export function getDocumentName(target: object | Function): string | undefined {
  const t = typeof target === 'function' ? target : target.constructor;
  return Reflect.getMetadata(DOCUMENT_NAME_KEY, t);
}
