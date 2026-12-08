export class UserContextModel {
  Id: string = 'SYSTEM';
  Name: string = 'System';
  Email: string = 'system@gemini-clone.local';

  constructor(init?: Partial<UserContextModel>) {
    if (init) {
      if (init.Id) this.Id = init.Id;
      if (init.Name) this.Name = init.Name;
      if (init.Email) this.Email = init.Email;
    }
  }
}

export class UserHeaderModel {
  CorrelationId?: string;
  UserAgent?: string;

  constructor(init?: Partial<UserHeaderModel>) {
    if (init) {
      this.CorrelationId = init.CorrelationId;
      this.UserAgent = init.UserAgent;
    }
  }
}
