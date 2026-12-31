export interface RoomParticipant {
  id: string
  name: string
  role: string
  isLocal: boolean
  isHost: boolean
  micOn: boolean
  cameraOn: boolean
}

export interface RoomChatMessage {
  id: string
  author: string
  text: string
  createdAt: string
  fromLocal?: boolean
  system?: boolean
}

export type ActivePanel = 'participants' | 'chat' | null
