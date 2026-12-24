export interface ICreateLocalUserInput {
  username: string;
  email: string;
  passwordHash: string;
}

export interface IAuthUser {
  id: string;
  username: string;
}
