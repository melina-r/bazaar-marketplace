import React from 'react';
import { StyleSheet } from 'react-native';
import { AttachStep, type ChildProps } from 'react-native-spotlight-tour';

type Props = {
  index: number;
  children: React.ReactElement<ChildProps>;
  fill?: boolean;
};

/** AttachStep defaults to alignSelf flex-start, which misaligns tab icons from their labels. */
export const TourAttachStep = ({ index, children, fill = false }: Props) => (
  <AttachStep index={index} fill={fill} style={fill ? styles.attachFill : styles.attach}>
    {children}
  </AttachStep>
);

const styles = StyleSheet.create({
  attach: {
    alignSelf: 'center',
  },
  attachFill: {
    alignSelf: 'stretch',
  },
});
