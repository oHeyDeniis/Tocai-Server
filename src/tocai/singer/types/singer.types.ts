export interface Singer {
  uuid: string;
  name: string;
  cpf: string;
  desc: string;
  password: string;
  email: string;
}

export type SafeSinger = Omit<Singer, "password">;

export interface RegisterSingerInput {
  name: string;
  cpf: string;
  desc?: string;
  password: string;
  email: string;
}

export interface LoginSingerInput {
  email: string;
  password: string;
}