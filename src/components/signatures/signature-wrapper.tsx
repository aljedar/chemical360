import React from 'react';
import SignatureCanvas from 'react-signature-canvas';

export default function SignatureWrapper({ canvasRef, ...props }: any) {
  return <SignatureCanvas ref={canvasRef} {...props} />;
}
