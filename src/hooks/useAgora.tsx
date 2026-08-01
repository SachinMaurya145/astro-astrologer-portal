import { useState, useEffect, useCallback, useRef } from 'react';
import AgoraRTC, { 
  IAgoraRTCClient, 
  ICameraVideoTrack, 
  IMicrophoneAudioTrack, 
  IRemoteVideoTrack, 
  IRemoteAudioTrack 
} from 'agora-rtc-sdk-ng';

const APP_ID = process.env.NEXT_PUBLIC_AGORA_APP_ID || '';
if (!APP_ID) console.warn('⚠️ NEXT_PUBLIC_AGORA_APP_ID is not set!');

export function useAgora() {
  const [localVideoTrack, setLocalVideoTrack] = useState<ICameraVideoTrack | null>(null);
  const [localAudioTrack, setLocalAudioTrack] = useState<IMicrophoneAudioTrack | null>(null);
  const [remoteUsers, setRemoteUsers] = useState<any[]>([]);
  const [joinState, setJoinState] = useState(false);
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [isVideoMuted, setIsVideoMuted] = useState(false);
  
  const clientRef = useRef<IAgoraRTCClient | null>(null);
  const isJoiningRef = useRef(false);
  const localTracksRef = useRef<{ audio: IMicrophoneAudioTrack | null; video: ICameraVideoTrack | null }>({
    audio: null,
    video: null
  });

  useEffect(() => {
    if (!clientRef.current) {
      clientRef.current = AgoraRTC.createClient({ mode: 'rtc', codec: 'vp8' });
    }

    const client = clientRef.current;

    const handleUserPublished = async (user: any, mediaType: 'audio' | 'video') => {
      const track = await client.subscribe(user, mediaType);
      console.log(`📡 Agora: Subscribed to ${mediaType} for user ${user.uid}`);
      
      setRemoteUsers(prev => {
        const index = prev.findIndex(u => u.uid === user.uid);
        if (index !== -1) {
          const updatedUsers = [...prev];
          updatedUsers[index] = {
            ...updatedUsers[index],
            audioTrack: user.audioTrack,
            videoTrack: user.videoTrack,
            uid: user.uid
          };
          return updatedUsers;
        }
        return [...prev, {
          uid: user.uid,
          audioTrack: user.audioTrack,
          videoTrack: user.videoTrack
        }];
      });

      if (mediaType === 'audio') {
        (track as IRemoteAudioTrack).play();
      }
    };

    const handleUserUnpublished = (user: any, mediaType: 'audio' | 'video') => {
      console.log(`📡 Agora: User ${user.uid} unpublished ${mediaType}`);
      setRemoteUsers(prev => {
        return prev.map(u => u.uid === user.uid ? {
          ...u,
          [`${mediaType}Track`]: null
        } : u);
      });
    };

    const handleUserLeft = (user: any) => {
      console.log(`📡 Agora: User ${user.uid} left`);
      setRemoteUsers(prev => prev.filter(u => u.uid !== user.uid));
    };

    client.on('user-published', handleUserPublished);
    client.on('user-unpublished', handleUserUnpublished);
    client.on('user-left', handleUserLeft);

    return () => {
      client.off('user-published', handleUserPublished);
      client.off('user-unpublished', handleUserUnpublished);
      client.off('user-left', handleUserLeft);
    };
  }, []);

  // Centralized Cleanup: Ensures tracks are closed when component unmounts or state resets
  useEffect(() => {
    return () => {
      console.log('🧹 Agora: Running global track cleanup');
      const { audio, video } = localTracksRef.current;
      if (audio) {
        audio.stop();
        audio.close();
        localTracksRef.current.audio = null;
      }
      if (video) {
        video.stop();
        video.close();
        localTracksRef.current.video = null;
      }
      if (clientRef.current) {
        clientRef.current.leave();
      }
    };
  }, []);

  const join = useCallback(async (channel: string, token: string, type: 'VOICE' | 'VIDEO', uid: number) => {
    if (!clientRef.current || !APP_ID) {
      console.error('Agora Client or APP_ID missing');
      return;
    }

    if (isJoiningRef.current || joinState) {
      console.warn('⚠️ Agora: Join already in progress or joined');
      return;
    }

    isJoiningRef.current = true;

    try {
      console.log(`🚀 Agora: Joining channel "${channel}" with UID: ${uid}`);
      await clientRef.current.join(APP_ID, channel, token, uid);
      
      let audioTrack: IMicrophoneAudioTrack | null = null;
      let videoTrack: ICameraVideoTrack | null = null;

      try {
        console.log('🎙️ Agora: Creating microphone track...');
        audioTrack = await AgoraRTC.createMicrophoneAudioTrack();
        console.log('✅ Agora: Audio track created');
      } catch (e) {
        console.error('❌ Agora: Failed to create audio track:', e);
      }

      if (type === 'VIDEO') {
        try {
          console.log('📷 Agora: Creating camera track...');
          videoTrack = await AgoraRTC.createCameraVideoTrack();
          console.log('✅ Agora: Video track created');
        } catch (e) {
          console.error('❌ Agora: Failed to create video track:', e);
        }
      }

      const tracksToPublish = [];
      if (audioTrack) tracksToPublish.push(audioTrack);
      if (videoTrack) tracksToPublish.push(videoTrack);

      if (tracksToPublish.length > 0) {
        console.log(`📤 Agora: Publishing ${tracksToPublish.length} tracks...`);
        await clientRef.current.publish(tracksToPublish);
        console.log('✅ Agora: Tracks published successfully');
      } else {
        console.warn('⚠️ Agora: No tracks to publish');
      }

      // SET STATE ONLY AT THE END
      localTracksRef.current = { audio: audioTrack, video: videoTrack };
      setLocalAudioTrack(audioTrack);
      setLocalVideoTrack(videoTrack);
      setJoinState(true);
      setIsAudioMuted(false);
      setIsVideoMuted(false);
      console.log('✅ Agora: Join & Publish Process Finished');
    } catch (error) {
      console.error('❌ Agora Join Critical Failure:', error);
    } finally {
      isJoiningRef.current = false;
    }
  }, [joinState]);

  const leave = useCallback(async () => {
    console.log('🚪 Agora: Leaving channel');
    const { audio, video } = localTracksRef.current;
    
    if (audio) {
      audio.stop();
      audio.close();
      localTracksRef.current.audio = null;
    }
    if (video) {
      video.stop();
      video.close();
      localTracksRef.current.video = null;
    }
    
    if (clientRef.current) {
      await clientRef.current.leave();
    }
    
    setLocalAudioTrack(null);
    setLocalVideoTrack(null);
    setRemoteUsers([]);
    setJoinState(false);
  }, []);

  const toggleAudio = useCallback(async () => {
    if (localAudioTrack) {
      const newState = !isAudioMuted;
      await localAudioTrack.setEnabled(!newState);
      setIsAudioMuted(newState);
    } else {
      alert('Microphone not detected or access denied. Please check your browser permissions.');
    }
  }, [localAudioTrack, isAudioMuted]);

  const toggleVideo = useCallback(async () => {
    if (localVideoTrack) {
      const newState = !isVideoMuted;
      await localVideoTrack.setEnabled(!newState);
      setIsVideoMuted(newState);
    } else {
      alert('Camera not detected or access denied. Please check your browser permissions.');
    }
  }, [localVideoTrack, isVideoMuted]);

  return {
    localVideoTrack,
    localAudioTrack,
    remoteUsers,
    joinState,
    isAudioMuted,
    isVideoMuted,
    toggleAudio,
    toggleVideo,
    join,
    leave
  };
}
